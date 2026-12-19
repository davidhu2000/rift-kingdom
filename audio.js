'use strict';

const defaultSettings = {
  sound: true,
  music: 45,
  effects: 70,
  voices: 82,
  ambience: 54,
  subtitles: true,
  weather: true,
  motion: true,
  cinematics: true,
  quality: 'high',
  bars: 'adaptive',
  camera: 65,
  edge: false,
  classic: false,
  autosave: true,
  lighting: 'theater',
  brightness: 100,
  track: 'auto',
};
// Reuse preferences and workshop maps. Old campaign states and replays use different rules.
const storageKey = key =>
  (['settings', 'nickname', 'difficulty', 'skirmish', 'layouts'].includes(key) ? 'riftline.2.' : 'riftkingdom.1.') +
  key;
function recall(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(storageKey(key))) ?? fallback;
  } catch {
    return fallback;
  }
}
function remember(key, value) {
  try {
    localStorage.setItem(storageKey(key), JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
let settings = { ...defaultSettings, ...recall('settings', {}) };
const audio = {
  voice: $('voice'),
  priority: 0,
  end: 0,
  beat: 0,
  track: -1,
  combat: 0,
  intensity: 0,
  throttle: {},
  unlock() {
    if (!settings.sound) return;
    if (!this.ctx) {
      try {
        const c = (this.ctx = new AudioContext());
        const compressor = c.createDynamicsCompressor();
        compressor.threshold.value = -14;
        compressor.ratio.value = 7;
        compressor.connect(c.destination);
        this.waves = instruments(c);
        this.ambient = c.createGain();
        this.ambient.connect(compressor);
        this.fx = c.createGain();
        this.bus = c.createGain();
        this.bus.gain.value = settings.music / 100;
        this.fx.connect(compressor);
        this.bus.connect(compressor);
        this.echoReturn = c.createGain();
        this.echoReturn.gain.value = 0.19;
        this.echoReturn.connect(this.bus);
        this.hiss = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
        const samples = this.hiss.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
        this.next = c.currentTime;
        this.nextScene = 0;
        this.nextMotion = 0;
        this.mix();
      } catch {
        this.ctx = null;
        return;
      }
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  },
  mix() {
    this.voice.volume = settings.sound ? settings.voices / 100 : 0;
    if (!this.ctx) return;
    const time = this.ctx.currentTime;
    this.fx.gain.setTargetAtTime(
      settings.sound ? (settings.effects / 100) * (this.priority ? 0.72 : 1) : 0,
      time,
      0.04
    );
    this.ambient.gain.setTargetAtTime(
      settings.sound ? (settings.ambience / 100) * (this.priority ? 0.46 : 1) : 0,
      time,
      0.24
    );
    this.bus.gain.setTargetAtTime(settings.sound ? (settings.music / 100) * (this.priority ? 0.42 : 1) : 0, time, 0.16);
  },
  mute() {
    settings.sound = !settings.sound;
    remember('settings', settings);
    if (settings.sound) this.unlock();
    this.mix();
    const btn = $('sound');
    btn.innerHTML = icon(settings.sound ? 'sound' : 'mute');
    btn.setAttribute('aria-pressed', settings.sound);
    for (const el of document.querySelectorAll('[data-go="sound"]'))
      el.innerHTML = icon(settings.sound ? 'sound' : 'mute');
  },
  speak(key, priority = 2) {
    if (
      !settings.sound ||
      !settings.voices ||
      !cues[key] ||
      this.priority > priority ||
      (priority === 1 && this.priority)
    )
      return;
    const [offset, duration] = cues[key];
    this.priority = priority;
    this.end = offset + duration + 0.08;
    this.voice.currentTime = offset;
    const sequence = (this.sequence = (this.sequence || 0) + 1);
    this.voice.play().catch(() => {
      if (this.sequence === sequence) this.stopVoice();
    });
    this.mix();
  },
  stopVoice() {
    this.priority = 0;
    this.voice.pause();
    this.mix();
  },
  speakUnit(action, units) {
    if (!units.length || performance.now() < this.replyAt) return;
    const hero = units.find(u => u.type === 'hero');
    if (hero) {
      const line = { choose: 0, move: 1, fire: 2, stop: 3 }[action];
      this.replyAt = performance.now() + 1400;
      this.speak('hero' + hero.legend + line, 1);
      return;
    }
    const lead = units[0];
    if (lead.building) return;
    if (worksUnits.includes(lead.type)) {
      this.replyAt = performance.now() + 1500;
      this.speak(lead.type + (action === 'move' ? 1 : action === 'choose' ? 0 : 2), 1);
      return;
    }
    const commander = types[lead.type].commander;
    if (commander != null) {
      this.replyAt = performance.now() + 1400;
      this.speak('lead' + commander + (['move', 'fire'].includes(action) ? (action === 'move' ? 1 : 2) : 0), 1);
      return;
    }
    let key = action === 'fire' ? 'fire' : action === 'stop' ? 'halt' : action === 'move' ? 'move' : 'choose';
    if (key === 'choose') {
      if (lead.type === 'engineer') key = 'tech';
      else if (lead.type === 'spy') key = 'spy';
      else if (lead.domain === 'air') key = 'air';
      else if (lead.domain === 'sea') key = 'sea';
    }
    this.replyAt = performance.now() + 1300;
    this.speak(key + (lead.side * 3 + Math.floor(Math.random() * 3)), 1);
  },
  // Synth voices for the score, interface and positional battlefield effects.
  note(shape, hz, end, duration, level, when = 0, cutoff = 0, attack = 0.006, music = false, pan = 0) {
    const c = this.ctx,
      at = c.currentTime + Math.max(0, when),
      noise = shape === 'noise',
      struck = shape === 'qin' || shape === 'jade' || shape === 'gu',
      solo = shape === 'dizi' || shape === 'bow';
    const src = noise ? c.createBufferSource() : c.createOscillator(),
      gain = c.createGain();
    if (noise) {
      src.buffer = this.hiss;
      src.loop = true;
    } else {
      if (this.waves[shape]) src.setPeriodicWave(this.waves[shape]);
      else src.type = shape;
      src.frequency.setValueAtTime(hz, at);
      const bend = shape === 'gu' ? 0.055 : solo || struck ? Math.min(0.13, duration * 0.35) : duration;
      src.frequency.exponentialRampToValueAtTime(Math.max(end, 8), at + bend);
      if (solo && duration > 0.3) {
        // Vibrato enters after the slide. Schedule it directly on the oscillator.
        let cents = shape === 'bow' ? 14 : 7;
        src.detune.setValueAtTime(0, at + 0.16);
        for (let t = 0.2; t < duration; t += 0.09) {
          src.detune.linearRampToValueAtTime(cents, at + t);
          cents *= -1;
        }
      }
    }
    let node = src;
    if (cutoff) {
      const filter = c.createBiquadFilter();
      filter.type = noise ? 'bandpass' : 'lowpass';
      filter.frequency.setValueAtTime(cutoff, at);
      if (struck) filter.frequency.exponentialRampToValueAtTime(Math.min(cutoff, 2.4 * end), at + duration * 0.42);
      filter.Q.value = noise ? 0.7 : 1;
      node.connect(filter);
      node = filter;
    }
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, level), at + attack);
    if (struck) gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, 0.29 * level), at + duration * 0.25);
    else if (this.waves[shape] || music === 'ambient')
      gain.gain.linearRampToValueAtTime(0.69 * level, at + attack + (duration - attack) * 0.54);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration + 0.01);
    node.connect(gain);
    node = gain;
    if (pan && c.createStereoPanner) {
      const p = c.createStereoPanner();
      p.pan.value = clamp(pan, -1, 1);
      node.connect(p);
      node = p;
    }
    node.connect(music === 'ambient' ? this.ambient : music ? this.phrase : this.fx);
    if (noise) src.start(at, Math.random() * this.hiss.duration);
    else src.start(at);
    src.stop(at + duration + 0.04);
  },
  play(key, pan = 0, intensity = 1) {
    if (!this.ctx || !settings.sound || !settings.effects) return;
    const t = this.ctx.currentTime;
    if ((this.throttle[key] || 0) > t) return;
    this.throttle[key] =
      t + ({ fire: 0.055, heavy: 0.08, impact: 0.07, explode: 0.09, hover: 0.05, deposit: 0.4 }[key] || 0.04);
    const pitch = 0.9 + Math.random() * 0.2;
    const tone = (a, b, d, v, off = 0, wave = 'sine', cut = 0) =>
      this.note(wave, a * pitch, b * pitch, d, v * intensity, off, cut, 0.004, false, pan);
    const noise = (f, d, v, off = 0) => tone(1, 1, d, v, off, 'noise', f);
    const chime = (note, duration, level, offset = 0, shape = 'jade') => {
      const f = frequency(note);
      this.note(shape, f, f, duration, level * intensity, offset, 2750, 0.004, false, pan);
    };
    switch (key) {
      case 'tesla':
        tone(180, 1800, 0.19, 0.115, 0, 'sawtooth', 2100);
        for (const offset of [0.2, 0.245, 0.29]) {
          noise(3800, 0.088, 0.18, offset);
          tone(1400, 175, 0.12, 0.08, offset, 'triangle');
        }
        break;
      case 'blossom':
        for (const [i, n] of [74, 81, 86, 90].entries()) chime(n, 1.1, 0.069, i * 0.12);
        noise(5500, 0.48, 0.085, 0.48);
        break;
      case 'broadside':
        for (let i = 0; i < 6; i++) {
          noise(2000 + (i % 2) * 1200, 0.1, 0.17, i * 0.061);
          tone(420, 60, 0.082, 0.13, i * 0.061, 'triangle');
        }
        break;
      case 'crescent':
        noise(1350, 0.33, 0.32);
        tone(740, 92, 0.29, 0.105, 0, 'triangle');
        chime(86, 0.78, 0.071, 0.32);
        tone(157, 39, 0.36, 0.24, 0.32);
        break;
      case 'tribute':
        for (const [i, n] of [90, 86, 81, 78, 74].entries()) chime(n, 0.57, 0.059, i * 0.07, 'qin');
        noise(2250, 0.23, 0.085, 0.25);
        break;
      case 'sunbird':
        tone(590, 1200, 0.155, 0.094);
        tone(1200, 350, 0.39, 0.093, 0.14, 'triangle');
        noise(880, 0.73, 0.31, 0.48);
        tone(162, 40, 0.54, 0.21, 0.52);
        break;
      case 'hammer':
        noise(980, 0.28, 0.18);
        tone(105, 250, 0.32, 0.11, 0, 'triangle');
        tone(228, 36, 0.5, 0.32, 0.35);
        noise(460, 0.47, 0.36, 0.36);
        break;
      case 'hunt':
        for (const [i, n] of [62, 69, 74].entries()) {
          tone(295 + i * 84, 710 + i * 90, 0.24, 0.051, i * 0.1);
          chime(n, 0.62, 0.075, 0.35 + i * 0.053, 'qin');
        }
        noise(2900, 0.25, 0.17, 0.46);
        break;
      case 'lance':
        tone(120, 880, 0.23, 0.097, 0, 'triangle');
        tone(2140, 64, 0.25, 0.142, 0.23, 'sawtooth', 2400);
        noise(660, 0.7, 0.36, 0.28);
        tone(99, 35, 0.63, 0.24, 0.28);
        break;
      case 'hover':
        chime(81, 0.105, 0.028);
        noise(3100, 0.041, 0.038);
        break;
      case 'click':
        noise(1950, 0.071, 0.14);
        chime(74, 0.21, 0.08);
        tone(175, 89, 0.13, 0.12);
        break;
      case 'back':
        chime(69, 0.14, 0.055);
        chime(62, 0.22, 0.075, 0.06, 'qin');
        break;
      case 'select':
        tone(670, 750, 0.08, 0.046);
        tone(1120, 1160, 0.085, 0.029, 0.05);
        break;
      case 'move':
        tone(460, 210, 0.11, 0.07);
        noise(2200, 0.07, 0.07);
        break;
      case 'warp':
        tone(250, 1820, 0.48, 0.15, 0, 'triangle');
        tone(1890, 92, 0.55, 0.14, 0.08);
        noise(3330, 0.74, 0.28);
        break;
      case 'arc':
        tone(920, 86, 0.18, 0.09, 0, 'sawtooth', 1380);
        noise(4300, 0.22, 0.19);
        noise(2520, 0.12, 0.14, 0.1);
        break;
      case 'ping':
        tone(1120, 1040, 0.3, 0.09);
        tone(1430, 1390, 0.32, 0.065, 0.11);
        break;
      case 'error':
        tone(195, 105, 0.18, 0.11, 0, 'triangle');
        tone(195, 105, 0.2, 0.095, 0.105, 'triangle');
        break;
      case 'fire':
        tone(520, 54, 0.19, 0.09, 0, 'sawtooth', 1100);
        noise(2750, 0.09, 0.16);
        tone(135, 54, 0.18, 0.16);
        break;
      case 'heavy':
        tone(215, 32, 0.37, 0.28, 0, 'triangle');
        noise(550, 0.45, 0.53);
        tone(1620, 63, 0.2, 0.09, 0, 'sawtooth', 1800);
        noise(2900, 0.082, 0.23);
        break;
      case 'impact':
        noise(1500, 0.23, 0.17);
        tone(112, 40, 0.23, 0.1);
        break;
      case 'explode':
      case 'surge': {
        const n = key === 'surge' ? 2 : 1;
        noise(650, 0.91 * n, 0.73);
        noise(220, 1.8 * n, 0.85, 0.045);
        noise(3900, 0.28 * n, 0.28);
        tone(160, 28, 1.25 * n, 0.38);
        for (let i = 0; i < 4; i++) noise(450 + i * 690, 0.44, 0.14, Math.random() * 0.47);
        break;
      }
      case 'built':
        tone(145, 57, 0.4, 0.17);
        noise(640, 0.22, 0.11);
        chime(50, 0.68, 0.092, 0.026, 'qin');
        chime(57, 0.64, 0.073, 0.095, 'qin');
        chime(74, 0.83, 0.044, 0.19);
        break;
      case 'promote':
        chime(69, 0.33, 0.071);
        chime(74, 0.56, 0.068, 0.08);
        break;
      case 'capture':
        for (const [i, pitch] of [55, 62, 69, 74].entries()) chime(pitch, 0.81, 0.065, 0.066 * i, 'qin');
        break;
      case 'deposit':
        noise(1820, 0.086, 0.045);
        chime(62, 0.29, 0.033, 0, 'qin');
        chime(69, 0.44, 0.024, 0.068);
        break;
      case 'scan':
      case 'field':
      case 'drop':
      case 'strike':
        noise(860, 1.4, 0.34);
        tone(85, 1500, 1.38, 0.17, 0, 'triangle');
        tone(923, 23, 1.64, 0.16, 0.12);
        break;
      case 'flyby':
        noise(385, 1.8, 0.41);
        tone(90, 275, 1.7, 0.25, 0, 'sawtooth', 740);
        noise(1600, 1.5, 0.19, 0.85);
        tone(435, 98, 1.45, 0.24, 1.1, 'triangle');
        noise(170, 2.2, 0.47, 1.18);
        break;
      case 'launch':
        noise(820, 1.3, 0.2);
        tone(132, 28, 1.4, 0.45);
        tone(540, 60, 0.55, 0.125);
        break;
      case 'victory':
      case 'defeat': {
        const won = key === 'victory';
        const cadence = won ? [50, 57, 62, 69, 67, 66, 74] : [62, 57, 53, 50, 45, 38];
        tone(135, 44, 1.43, 0.23);
        cadence.forEach((p, i) => chime(p, 1.95, 0.117, (won ? 0.17 : 0.32) * i, 'qin'));
        chime(won ? 74 : 50, 2.6, 0.064, won ? 1.02 : 1.6);
        break;
      }
    }
  },
  update(track) {
    if (this.priority && this.voice.currentTime >= this.end) this.stopVoice();
    if (!this.ctx || !settings.sound || this.ctx.state !== 'running') return;
    if (game && settings.ambience && (playing() || intro)) sceneSound(this, game, view);
    if (!settings.music) return;
    if (!game || game.result) this.combat = 0;
    if (
      game?.result ||
      (!game && ['campaign', 'provinces', 'skirmish', 'host', 'armies', 'lobby', 'workshop'].includes(screenPage))
    )
      track = 4;
    else if (game?.story.kind === 'raid' && game.story.phase > 0) track = 3;
    if (settings.track !== 'auto' && score[+settings.track]) track = +settings.track;
    const now = this.ctx.currentTime;
    const song = score[track],
      beat = 15 / song.bpm;
    if (this.track !== track) {
      // Crossfade ringing notes without interrupting field sounds or the radio.
      this.phrase?.gain.setTargetAtTime(0, now, 0.14);
      this.phrase = this.ctx.createGain();
      this.phrase.connect(this.bus);
      const echo = this.ctx.createDelay(1);
      echo.delayTime.value = beat * 3;
      this.phrase.connect(echo);
      echo.connect(this.echoReturn);
      this.track = track;
      this.beat = 0;
      this.intensity = 0;
      this.next = now + (game?.result ? 2.4 : 0.05);
    }
    if (this.next < now - 0.15) this.next = now;
    while (this.next < now + 0.18) {
      playPhrase(this, song, this.beat++, this.next - now, beat);
      this.next += beat;
      this.combat = Math.max(0, this.combat - beat);
    }
  },
};
$('voice').onended = () => audio.stopVoice();
$('voice').ontimeupdate = () => {
  if (audio.priority && audio.voice.currentTime >= audio.end) audio.stopVoice();
};
document.addEventListener('pointerdown', () => audio.unlock(), true);
document.addEventListener('keydown', () => audio.unlock(), true);
document.addEventListener('pointerover', e => {
  if (e.target.closest('button') && !e.target.closest('button').contains(e.relatedTarget)) audio.play('hover');
});
