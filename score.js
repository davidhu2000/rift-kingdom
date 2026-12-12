'use strict';

// The four themes share a sixteen-step clock. Each eight-bar phrase has a
// different arrangement, leaving room for field audio between the big sections.
const score = [
  {
    name: 'Under the Surface',
    bpm: 82,
    tonic: 38,
    roots: [0, -4, -7, -2, 0, 3, -4, -5],
    pulse: [0, 7, 12, 14, 15, 19, 14, 12],
    melody: [
      [0, 24, 6],
      [7, 31, 4],
      [12, 29, 3],
      [18, 26, 5],
      [24, 24, 8],
      [36, 19, 6],
      [43, 24, 4],
      [48, 22, 10],
    ],
  },
  {
    name: 'Slipstream',
    bpm: 117,
    tonic: 38,
    roots: [0, 0, -4, -2, 5, 3, -5, -2],
    pulse: [0, 7, 12, 7, 10, 12, 15, 7],
    melody: [
      [0, 24, 5],
      [6, 27, 2],
      [8, 31, 7],
      [16, 34, 4],
      [20, 31, 3],
      [24, 29, 5],
      [30, 27, 5],
      [38, 24, 4],
      [44, 19, 3],
      [48, 22, 7],
      [56, 26, 3],
      [60, 22, 3],
    ],
  },
  {
    name: 'Black Foundry',
    bpm: 128,
    tonic: 33,
    roots: [0, 0, 3, 5, 0, 0, -4, -5],
    pulse: [0, 0, 7, 0, 12, 7, 0, 3],
    melody: [
      [0, 12, 5],
      [6, 12, 2],
      [8, 19, 3],
      [11, 24, 4],
      [18, 15, 3],
      [22, 14, 3],
      [28, 12, 4],
      [32, 15, 6],
      [39, 22, 2],
      [42, 19, 4],
      [48, 17, 6],
      [56, 12, 3],
      [60, 19, 3],
    ],
  },
  {
    name: 'Overload',
    bpm: 142,
    tonic: 35,
    roots: [0, -2, -4, 3, 0, -2, 5, -5],
    pulse: [0, 7, 10, 12, 0, 12, 19, 17],
    melody: [
      [0, 24, 3],
      [3, 31, 3],
      [6, 34, 2],
      [8, 36, 6],
      [14, 38, 5],
      [22, 34, 5],
      [28, 29, 3],
      [32, 27, 5],
      [38, 31, 5],
      [44, 24, 3],
      [48, 26, 4],
      [54, 31, 3],
      [60, 22, 3],
    ],
  },
];

function instruments(ctx) {
  const timbres = {
    glass: [1, 0.08, 0.32, 0.018, 0.02, 0.09, 0.04, 0.008, 0.055],
    brass: [1, 0.75, 0.57, 0.43, 0.2, 0.24, 0.1, 0.13, 0.1, 0.06, 0.04, 0.025, 0.01],
    wire: [1, 0.17, 0.59, 0.12, 0.34, 0.055, 0.19, 0.07, 0.16, 0.05, 0.09, 0.045, 0.05, 0.025, 0.009],
    choir: [1, 0.27, 0.16, 0.19, 0.22, 0.33, 0.11, 0.065, 0.041, 0.03, 0.024, 0.019, 0.011],
  };
  const table = {};
  for (const [name, peaks] of Object.entries(timbres)) {
    table[name] = ctx.createPeriodicWave(new Float32Array(peaks.length + 1), new Float32Array([0, ...peaks]));
  }
  return table;
}

function playPhrase(mix, song, index, when, step) {
  const n = index % 16,
    bar = Math.floor(index / 16) % 64,
    section = bar >> 3;
  const menu = mix.track === 0,
    industrial = mix.track === 2,
    raid = mix.track === 3;
  const action = raid || (!menu && mix.combat > 0);
  const drums = action || (menu ? [2, 3, 5, 6].includes(section) : section !== 4);
  const breakdown = !action && (section === 4 || (section === 7 && bar % 8 >= 4));
  const theme = action || [1, 3, 5, 6].includes(section) || (menu && section === 0);
  const change = section === 2 || section === 5;
  const degree = song.roots[(bar + (change ? 4 : 0)) % 8],
    root = song.tonic + degree;
  const third = [0, 5, -5, -7].includes(degree) ? 3 : 4;
  const note = (pitch, beats, v, wave = 'triangle', cut = 0, rise = 0.008, pan = 0, delay = 0) => {
    const hz = 440 * 2 ** ((pitch - 69) / 12);
    mix.note(wave, hz, hz, beats * step, v, when + delay, cut, rise, true, pan);
  };
  const drum = (freq, d, v, delay = 0, pan = 0) => mix.note('noise', 1, 1, d, v, when + delay, freq, 0.003, true, pan);
  if (!n) {
    const chord = [0, 7, 12 + third, 26];
    chord.forEach((interval, i) => {
      const channel = i % 2 ? 0.63 : -0.63;
      note(root + interval, 20, 0.061 - i * 0.007, 'choir', 610 + i * 185, step * 2.3, channel);
      note(root + interval + 0.065, 19, 0.038 - i * 0.005, 'wire', 500 + i * 172, step * 2.7, -channel);
    });
    note(root - 12, 19, 0.21, 'sine', 0, 0.12);
    if (bar % 8 === 0) {
      drum(6100, 2.3, 0.108, 0, -0.36);
      drum(7500, 2.5, 0.08, 0.036, 0.36);
      mix.note('sine', 105, 32, 1.9, 0.31, when, 0, 0.025, true);
    }
    if (!menu && theme) {
      note(root + 12, 10, 0.1, 'brass', 690, 0.12, -0.34);
      note(root + 19, 8, 0.065, 'wire', 1060, 0.14, 0.36);
    }
  }
  if (!breakdown && (n % 4 === 0 || (drums && [3, 10, industrial ? 7 : 14].includes(n)))) {
    note(root, drums ? 2.9 : 5, drums ? 0.18 : 0.094, industrial ? 'wire' : 'triangle', industrial ? 416 : 620);
    if (drums) note(root + 7, 2, 0.057, 'sawtooth', 430);
  }
  if (!(n % 2) && (!theme || n < 9) && (!breakdown || n % 8 === 0)) {
    let v = song.pulse[(n / 2 + (bar % 4) * 3) % 8];
    if (v === 15 || v === 3) v += third - 3;
    note(root + v + (drums ? 12 : 24), 4.2, theme ? 0.044 : 0.066, 'triangle', 1800, 0.012, Math.sin(index * 4) * 0.55);
    note(root + v + 24, 2.5, 0.013, 'glass', 2150, 0.005, 0.41);
  }
  if (theme) {
    const lead = song.melody.find(([beat]) => beat === index % 64);
    if (lead) {
      const [, offset, len] = lead;
      const pitch = song.tonic + offset + (section === 6 && !raid ? 12 : 0);
      note(
        pitch,
        len + 1,
        menu ? 0.074 : 0.094,
        menu ? 'glass' : industrial ? 'brass' : 'wire',
        menu ? 2220 : 1510,
        0.035,
        -0.19
      );
      note(pitch + 0.072, len + 0.82, 0.061, industrial ? 'wire' : 'choir', 1240, 0.048, 0.29, 0.019);
    }
  }
  if (!drums) return;
  if (n === 0 || n === 8 || n === 6 || (action && [3, 10, 11, 14].includes(n))) {
    mix.note('sine', 167, 38, 0.43, 0.37, when, 0, 0.003, true);
    drum(180, 0.27, 0.27);
    drum(3200, 0.078, 0.056);
  }
  if (n === 4 || n === 12) {
    drum(1640, 0.28, 0.2);
    drum(450, 0.34, 0.16, 0.019);
    note(51, 2.3, 0.099);
  }
  if (n % 2 || action) drum(8300, n % 4 === 3 ? 0.17 : 0.068, 0.033, 0, ((n % 3) - 1) * 0.39);
  if ((industrial || action || bar % 4 === 3) && [0, 3, 8, 10, 14].includes(n)) {
    note(root + 12, 2, 0.055, 'sawtooth', 1240, 0.009, -0.42);
    note(root + 19, 1.9, 0.043, 'sawtooth', 1160, 0.01, 0.32);
  }
  if (bar % 8 === 7 && [7, 10, 12, 13, 14, 15].includes(n)) {
    const pitch = 180 - n * 4.5;
    mix.note('sine', pitch, pitch * 0.5, 0.48, 0.24, when, 0, 0.004, true, n / 11 - 0.98);
    drum(360, 0.31, 0.13);
  }
}

// Weather and vehicle texture live on their own gain bus. Only sounds inside
// the camera and the player's vision can reveal activity.
function sceneSound(mix, g, view) {
  const now = mix.ctx.currentTime;
  const wind = (f, d, level, pan = 0, rise = 0.5, delay = 0) =>
    mix.note('noise', 1, 1, d, level, delay, f, rise, 'ambient', pan);
  const hum = (f, end, d, level, pan = 0, rise = 0.25, delay = 0) =>
    mix.note('sine', f, end, d, level, delay, 0, rise, 'ambient', pan);
  if (now >= mix.nextScene) {
    const pan = Math.random() * 1.5 - 0.75;
    mix.nextScene = now + 1.7 + Math.random() * 0.72;
    wind(210 + Math.random() * 100, 4.5, 0.095, pan, 1.38);
    switch (g.map) {
      case 'junction':
        wind(3800, 4, 0.082, -pan, 0.97);
        wind(1200, 4.5, 0.093, pan, 0.71);
        if (Math.random() < 0.2) {
          hum(85, 34, 2.3, 0.14, pan, 0.12);
          wind(182, 2.8, 0.33, pan, 0.17);
        }
        break;
      case 'valley':
        wind(920, 3.5, 0.066, pan, 1.2);
        if (Math.random() < 0.28) {
          hum(1740, 2340, 0.15, 0.014, -pan, 0.016, 0.72);
          hum(2220, 1690, 0.23, 0.017, -pan, 0.017, 0.94);
        }
        break;
      case 'hollow':
        for (const [i, hz] of [294, 440, 659, 880].entries())
          hum(hz, hz * 0.995, 3.6, 0.014, Math.sin(i * 4 + pan), 0.97, i * 0.29);
        break;
      case 'caldera':
        wind(98, 4.8, 0.26, pan, 1);
        hum(51, 41, 3.2, 0.056, pan, 1.15);
        for (let i = 0; i < 7; i++) wind(1200 + Math.random() * 2600, 0.098, 0.07, -pan, 0.003, Math.random() * 2.3);
        break;
      case 'frost':
        hum(265, 329, 3.8, 0.014, pan, 1.3);
        wind(560, 4.6, 0.13, pan, 1.12);
        break;
      case 'basin':
        wind(480, 4.2, 0.096, -pan, 0.62);
        wind(1530, 2.9, 0.043, pan, 1.6);
        break;
      default: {
        const surf = g.nav.terrain[indexAt(view.x, view.y)] === 2 ? 1 : 0.59;
        wind(850, 3.6, 0.185 * surf, pan, 1.12);
        wind(3400, 3.8, 0.084 * surf, -pan, 1.05, 0.4);
        if (Math.random() < 0.22) hum(137, 131, 2.1, 0.044, pan, 0.33, 0.18);
      }
    }
  }
  if (now < mix.nextMotion || planner.active || replay?.paused) return;
  mix.nextMotion = now + 0.62;
  const lead = closest(
    view,
    g.actors,
    u => u.moving && !u.building && !types[u.type].infantry && view.onScreen(u) && view.sees(g, u)
  );
  if (!lead) return;
  const pan = clamp(((lead.x - view.x) * view.scale * 1.6) / view.w, -1, 1);
  if (fixedWing(lead)) {
    wind(440, 1.2, 0.135, pan, 0.28);
    hum(217, 146, 1.12, 0.028, pan);
    wind(1380, 0.98, 0.075, pan, 0.26, 0.14);
  } else if (lead.domain === 'sea' || lead.domain === 'hover') {
    wind(1680, 0.92, 0.095, pan, 0.22);
    hum(109, 90, 0.96, 0.046, pan, 0.16);
  } else {
    const rev = 54 + lead.width * 0.36;
    mix.note('triangle', rev, rev * 0.91, 0.95, 0.065, 0, 210, 0.2, 'ambient', pan);
    wind(248, 1, 0.102, pan, 0.24);
  }
}
