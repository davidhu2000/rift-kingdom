'use strict';

// One sixteenth-note clock. Each melody entry gives the onset, MIDI note,
// length and optional approach in semitones. Hu's D–A–G–F–D opens the score.
// prettier-ignore
const score = [
  {
    name: 'Jade Sky',
    bpm: 78,
    roots: [38, 34, 41, 36, 31, 38, 36, 38],
    strings: [[0, 0], [6, 1], [10, 2], [14, 1]],
    melody: [
      [0, 62, 5], [6, 69, 8, -2], [16, 67, 4], [21, 65, 3], [24, 62, 7],
      [34, 65, 4], [39, 69, 3], [42, 72, 8, -2], [52, 67, 5], [58, 64, 4],
      [64, 62, 6, -1], [71, 67, 2], [74, 69, 5], [80, 74, 9, -2], [90, 72, 3],
      [96, 67, 7], [104, 64, 3], [108, 65, 3, 2], [112, 62, 11],
    ],
  },
  {
    name: 'Shanhe',
    bpm: 104,
    roots: [43, 40, 36, 43, 45, 36, 38, 43],
    strings: [[0, 0], [3, 1], [6, 2], [10, 3], [12, 2], [15, 1]],
    melody: [
      [0, 67, 4], [6, 74, 5, -2], [12, 72, 4], [17, 71, 3], [20, 67, 6],
      [28, 64, 3], [32, 67, 4], [38, 69, 3], [42, 76, 5, -2], [48, 74, 10],
      [64, 69, 4], [70, 72, 4, -1], [76, 76, 6], [84, 74, 3], [87, 72, 5],
      [96, 69, 3], [100, 67, 3], [104, 62, 7, 2], [112, 67, 9], [124, 64, 2],
    ],
  },
  {
    name: 'Meridian',
    bpm: 114,
    roots: [33, 33, 41, 38, 33, 36, 31, 33],
    strings: [[0, 0], [4, 2], [7, 0], [10, 1], [14, 3]],
    melody: [
      [0, 57, 7], [10, 64, 4, -1], [14, 60, 4], [22, 57, 7],
      [32, 65, 6, -1], [39, 64, 3], [44, 60, 3], [48, 62, 9, 2], [60, 57, 3],
      [64, 57, 3], [68, 60, 4], [74, 64, 5, -2], [80, 67, 6], [87, 64, 3],
      [92, 62, 9], [103, 55, 5], [110, 60, 2], [112, 57, 12, -1],
    ],
  },
  {
    name: 'Eclipse',
    bpm: 134,
    roots: [38, 38, 36, 34, 31, 38, 33, 38],
    strings: [[0, 0], [3, 1], [6, 2], [8, 1], [11, 3], [14, 2]],
    melody: [
      [0, 62, 4], [6, 69, 3], [10, 67, 3], [14, 65, 2], [16, 62, 8],
      [26, 57, 4], [32, 60, 6], [38, 67, 4], [42, 72, 6, -2], [48, 70, 9],
      [58, 69, 3], [64, 67, 4], [70, 62, 4], [74, 67, 5], [80, 69, 7],
      [88, 74, 4, -2], [94, 72, 5], [102, 69, 6], [108, 64, 3], [112, 62, 10],
    ],
  },
  {
    name: 'Star Chart',
    bpm: 72,
    roots: [38, 41, 31, 36, 38, 34, 36, 38],
    strings: [[0, 1], [9, 0], [14, 2]],
    melody: [
      [0, 50, 8], [10, 57, 5, -2], [20, 60, 7], [30, 57, 2],
      [32, 55, 8], [42, 53, 4, 2], [50, 52, 7], [60, 48, 3],
      [64, 50, 8], [74, 57, 5], [82, 62, 7, -2], [94, 58, 2],
      [96, 55, 8], [106, 52, 4], [112, 50, 12],
    ],
  },
];

// Open voicings with common tones between adjacent chords.
const chordVoicings = {
  31: [50, 55, 57, 62],
  33: [52, 57, 60, 64],
  34: [53, 58, 62, 65],
  36: [52, 55, 60, 67],
  38: [50, 57, 62, 65],
  40: [52, 59, 62, 67],
  41: [53, 57, 60, 67],
  43: [55, 59, 62, 69],
  45: [52, 57, 60, 64],
};

function instruments(ctx) {
  const timbres = {
    jade: [1, 0.08, 0.32, 0.018, 0.02, 0.09, 0.04, 0.008, 0.055],
    qin: [1, 0.66, 0.16, 0.31, 0.28, 0.045, 0.12, 0.14, 0.024, 0.052, 0.074, 0.015, 0.027],
    dizi: [1, 0.36, 0.048, 0.14, 0.11, 0.025, 0.071, 0.026, 0.034, 0.018],
    bow: [1, 0.49, 0.52, 0.27, 0.31, 0.22, 0.11, 0.23, 0.14, 0.05, 0.08, 0.024, 0.021],
    gu: [1, 0.46, 0.13, 0.05, 0.015],
    haze: [1, 0.27, 0.16, 0.19, 0.22, 0.33, 0.11, 0.065, 0.041, 0.03, 0.024, 0.019, 0.011],
  };
  const table = {};
  for (const [name, peaks] of Object.entries(timbres)) {
    table[name] = ctx.createPeriodicWave(new Float32Array(peaks.length + 1), new Float32Array([0, ...peaks]));
  }
  return table;
}

const frequency = pitch => 440 * 2 ** ((pitch - 69) / 12);

function playPhrase(mix, song, index, when, step) {
  const n = index % 16,
    bar = Math.floor(index / 16) % 8,
    section = Math.floor(index / 128) % 8;
  const chart = mix.track === 4,
    home = mix.track === 0,
    meridian = mix.track === 2,
    field = !chart && !home;
  // Let the drum line swell into a fight and settle over the next few measures.
  const target = mix.track === 3 || (field && mix.combat > 0) ? 1 : 0;
  mix.intensity += clamp(target - mix.intensity, -step / 4, step);
  const tension = mix.intensity;
  const sparse = tension === 0 && (section === 4 || (section === 7 && bar >= 4));
  const root = song.roots[bar],
    chord = chordVoicings[root];
  const note = (shape, pitch, length, level, cutoff, pan, attack = 0.005, offset = 0, bend = 0) =>
    mix.note(
      shape,
      frequency(pitch + bend),
      frequency(pitch),
      length * step,
      level,
      when + offset,
      cutoff,
      attack,
      true,
      pan
    );
  const noise = (cut, duration, level, pan, delay = 0, rise = 0.004) =>
    mix.note('noise', 1, 1, duration, level, when + delay, cut, rise, true, pan);

  if (n === 0) {
    note('haze', root, 19, 0.13, 490, 0, 0.24);
    note('sine', root - 12, 19, 0.18, 0, 0, 0.05);
    for (const i of [0, 2, 3]) {
      const pan = i === 2 ? -0.56 : 0.56;
      note('haze', chord[i], 20, 0.06 - i * 0.007, 940 + i * 180, pan, 2.4 * step);
      if (!sparse) note('triangle', chord[i] + 0.065, 19, 0.037, 1100, -pan, 3 * step);
    }
    if (!bar) {
      // A bell with a slightly inharmonic overtone marks the orbit.
      note('jade', chord[2] + 12, 16, 0.05, 3200, -0.45);
      note('sine', chord[2] + 31.4, 9, 0.014, 0, 0.49);
      noise(4800, 2.3, 0.063, 0.38, 0, 0.28);
    }
  }

  // Stagger the thumb and fingers across opposite sides of the stereo field.
  const pluck = song.strings.find(([beat]) => beat === n);
  if (pluck && (!sparse || n === 0)) {
    const voice = pluck[1],
      pitch = chord[voice] + (chart || section === 2 ? 12 : 0),
      pan = voice % 2 ? 0.37 : -0.47;
    note('qin', pitch, 6, n ? 0.082 : 0.12, 3200, pan);
    if (n === 0 || n === 10) note('jade', pitch + 12, 3.2, 0.028, 3800, -pan, 0.004, 0.026);
  }
  if (!sparse && (bar === 3 || bar === 7) && n === 14 && section % 2 === 1) {
    chord.forEach((p, i) => note('qin', p + 12, 4, 0.056, 2900, 0.58 - i * 0.34, 0.003, i * step * 0.33));
  }

  const lead = song.melody.find(([beat]) => beat === index % 128);
  if (lead && !sparse && (section !== 2 || bar >= 4)) {
    const [, pitch, len, bend = 0] = lead;
    const bowed = meridian || bar >= 4 !== (section % 2 === 1);
    if (chart || section === 5) {
      note('qin', pitch, len + 2, 0.18, 2900, -0.12, 0.006, 0, bend);
      note('jade', pitch + 12, len, 0.041, 2700, 0.45, 0.005, 0.032);
    } else if (bowed) {
      note('bow', pitch, len + 1, 0.12, 1940, 0.21, 0.061, 0, bend);
      note('haze', pitch - 12.04, len + 1, 0.059, 780, -0.26, 0.074);
    } else {
      note('dizi', pitch, len + 1, 0.099, 3200, -0.13, 0.035, 0, bend);
      noise(3100, len * step, 0.043, -0.13, 0, 0.021);
    }
  }
  if (chart || (home && ![2, 3, 5, 6].includes(section)) || sparse) return;
  if (n % 4 === 0 || (tension && [3, 10, 14].includes(n))) {
    const pulse = n % 4 === 0 ? 0.11 : tension * 0.12;
    note(meridian ? 'sawtooth' : 'triangle', root, 4, pulse, meridian ? 285 : 510, 0);
  }
  // Two hide drums answer in unequal groups. The quieter strokes fill in first.
  const main = n === 0 || n === 8,
    reply = n === 6 || n === 12;
  if (main || reply || (tension && [3, 10, 11, 14].includes(n))) {
    const level = main ? 0.22 + 0.15 * tension : reply ? 0.13 + 0.14 * tension : 0.21 * tension;
    const hz = main ? 58 : n % 2 ? 105 : 86,
      pan = main ? -0.16 : 0.27;
    mix.note('gu', hz * 2.1, hz, 0.46, level, when, 0, 0.004, true, pan);
    noise(hz * 4, 0.32, level * 0.9, pan);
    noise(2800, 0.068, level * 0.29, pan);
  }
  if (n === 4 || n === 12) {
    note('qin', meridian ? 50 : 57, 1.7, 0.087, 2150, -0.27);
    noise(1400, 0.2, 0.091 + tension * 0.14, 0.12);
  }
  if (tension && n % 2) noise(6000, n === 15 ? 0.16 : 0.074, 0.048 * tension, ((n % 3) - 1) * 0.41);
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
    // The same impeller sound returns at the wells after the Yunxi mission.
    const filling =
      g.story.kind === 'capture' && g.story.held && !g.get(g.story.bridge)?.broken && !gridIssue(g.teams[0], 2);
    const pump = g.actors.find(
      u =>
        ((filling && u.id === g.story.targets[0]) || (u.type === 'pump' && u.team >= 0)) &&
        view.onScreen(u) &&
        view.sees(g, u)
    );
    if (pump) {
      const x = clamp(((pump.x - view.x) * view.scale * 1.6) / view.w, -1, 1);
      hum(74, 98, 1.9, 0.077, x, 0.27);
      wind(460, 2.6, 0.18, x, 0.58);
      wind(1970, 2.4, 0.087, x, 0.42, 0.31);
    }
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
