'use strict';

const paths = {
  cash: 'M3 8 12 3l9 5-9 5z M3 8v4l9 5 9-5V8 M3 15v2l9 5 9-5v-2 M12 13v4',
  power: 'M14 2 4 14h7l-1 8 10-13h-7z',
  army: 'M16 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2 M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M16 4a4 4 0 0 1 0 7 M17 14q5 1 5 6v1',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 6v6l4 2',
  speed: 'M3 5v14l9-7z M13 5v14l9-7z',
  sound: 'M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8 M19 5q6 7 0 14',
  mute: 'M3 9h4l5-5v16l-5-5H3z M16 9l6 6 M16 15l6-6',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 4 3q-1 .5-1 2 M12 17v.3',
  pause: 'M6 4h4v16H6z M14 4h4v16h-4z',
  play: 'M6 4v16l14-8z',
  objective: 'M12 2 22 12 12 22 2 12z M12 8v8 M8 12h8',
  locate: 'M9 3H3v6 M15 3h6v6 M3 15v6h6 M21 15v6h-6 M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  plus: 'M5 12h14 M12 5v14',
  minus: 'M5 12h14',
  close: 'M5 5l14 14 M5 19 19 5',
  home: 'M3 10 12 3l9 7 M5 9v12h5v-7h4v7h5V9',
  location: 'M19 10a7 7 0 0 0-14 0q0 5 7 12 7-7 7-12 M14 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  expand: 'M3 9V3h6 M15 3h6v6 M3 15v6h6 M21 15v6h-6 M3 3l6 6 M15 15l6 6 M3 21l6-6 M21 3l-6 6',
  select: 'M8 3H3v5 M16 3h5v5 M3 16v5h5 M21 16v5h-5 M7 15l5-5 5 5 M7 10l5-5 5 5 M12 11v7',
  structures: 'M2 21h20 M4 21V9l8-4 8 4v12 M12 5V2 M9 21v-7h6v7 M7 11h10',
  unit: 'M2 16q0-3 3-3h14a3 3 0 0 1 0 6H5q-3 0-3-3 M6 13l2-6h8l2 6 M15 8l6-4 M6 16h.1 M12 16h.1 M18 16h.1',
  queue: 'M8 5h13 M8 12h13 M8 19h13 M3 5h.5 M3 12h.5 M3 19h.5',
  lock: 'M5 10h14v11H5z M8 10V7a4 4 0 1 1 8 0v3 M12 15v2',
  error: 'M12 3 2 21h20z M12 10v4 M12 17v.2',
  ready: 'M21 12a9 9 0 1 1-9-9 M8 12l4 4 10-11',
  move: 'M12 2v20 M2 12h20 M8 6l4-4 4 4 M8 18l4 4 4-4 M6 8l-4 4 4 4 M18 8l4 4-4 4',
  attack: 'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0 M12 1v6 M12 17v6 M1 12h6 M17 12h6 M12 12h.1',
  hold: 'M12 2 4 5v6q0 7 8 11 8-4 8-11V5z M12 7v9 M8 10h8',
  follow: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
  stop: 'M5 5h14v14H5z',
  mine: 'M2 10 7 4h10l5 6-10 11z M2 10h20 M7 4l5 17 5-17',
  rally: 'M5 22V3 M5 4q4-3 8 0t8 0v10q-4 3-8 0t-8 0',
  repair: 'M21 5a6 6 0 0 1-7 8L6 21l-3-3 8-8a6 6 0 0 1 8-7l-4 4 2 2z',
  save: 'M4 3h13l4 4v14H3V3z M8 3v6h8V3 M7 21v-7h10v7',
  load: 'M4 5h6l3 3h7v3 M3 5v15h16l3-9H7l-4 9',
  restart: 'M4 11a8 8 0 1 1 2 7 M4 4v7h7',
  back: 'M20 12H4 M11 5l-7 7 7 7',
  air: 'M2 14l8-5 1-6 1-1 1 1 1 6 8 5v2l-8-2v4l2 2v1l-4-1-4 1v-1l2-2v-4l-8 2z',
  sea: 'M2 18l2-7 8-3 8 3 2 7 M12 8v9 M7 9V5h10v4 M12 5V2 M2 21q2-4 5-1t5-1q3 3 5 1t5 1',
  research: 'M9 3h6 M10 3v6L4 18q-1.5 3 2 3h12q3.5 0 2-3l-6-9V3 M7 14h10 M10 17h.2 M14 18h.2',
  campaign: 'M5 21V3q3-2 7 0t8 0v11q-3 2-8 0t-7 0 M10 8h5 M12 6v5',
  skirmish: 'M4 4l5 1 11 14-2 2L5 9z M14 19l6-6 M14 8l3-3 4-1-1 5-4 4 M10 15l-6 6-2-2 6-6 M4 13l6 6',
  network:
    'M7 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M21 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M14 19a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M7 5h10 M6 7l5 10 M18 7l-5 10',
  manual: 'M12 6Q7 3 2 4v15q5-1 10 2 5-3 10-2V4q-5-1-10 2v15 M6 9l3 1 M6 13l3 1 M15 10l3-1 M15 14l3-1',
  settings:
    'M3 6h6 M14 6h7 M3 12h11 M19 12h2 M3 18h2 M10 18h11 M13 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M18 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M10 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  next: 'M5 12h14l-7-7m7 7-7 7',
  chevron: 'M9 5l7 7-7 7',
  down: 'M5 9l7 7 7-7',
  career: 'M6 3h12v6q0 7-6 7t-6-7z M6 5H2q0 8 5 8 M18 5h4q0 8-5 8 M12 16v4 M7 21h10',
  star: 'M12 3l3 6 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z',
  medal: 'M7 4h10l3 5-8 8-8-8z M8 13v8l4-2 4 2v-8',
  scan: 'M12 12 20 4 M21 11A9 9 0 1 1 15 3 M17 11a5 5 0 1 1-5-4 M12 12h.2',
  field: 'M12 2 3 7v10l9 5 9-5V7z M3 7l9 5 9-5 M12 12v10',
  drop: 'M2 12a10 10 0 0 1 20 0q-4-3-7 0-3-3-6 0-3-3-7 0z M9 12q-1-5 3-10 4 5 3 10 M4 12l6 7 M20 12l-6 7 M10 18h4v4h-4z',
  strike: 'M3 21l8-8 M5 10l3 1 M13 16l1 4 M7 17l-5-1 M18 13l4-4-5-1 1-6-6 3-4-2 1 5 5 6z',
  unload: 'M4 13v7h16v-7 M12 3v12 M7 10l5 5 5-5',
  deploy: 'M4 11h16v9H4z M12 3v8 M7 7l5-4 5 4 M8 16h8 M12 13v6',
  patrol: 'M4 9a8 8 0 0 1 15-1l1 2 M20 5v5h-5 M20 15a8 8 0 0 1-15 1l-1-2 M4 19v-5h5',
  box: 'M4 4h5v5H4z M4 15h5v5H4z M15 4h5v5h-5z M15 15h5v5h-5z',
  line: 'M2 9h4v5H2z M10 9h4v5h-4z M18 9h4v5h-4z',
  wedge: 'M2 14h4v5H2z M10 5h4v5h-4z M18 14h4v5h-4z',
  spread: 'M2 2h5v5H2z M2 17h5v5H2z M17 2h5v5h-5z M17 17h5v5h-5z',
  chat: 'M4 4h16v13H9l-5 4z M8 9h8 M8 13h4',
  exit: 'M11 3H3v18h8 M8 12h13l-5-5 M21 12l-5 5',
  copy: 'M8 8h13v13H8z M4 17H3V3h14v1',
  key: 'M13 9a5 5 0 1 1 4 4h-2l-8 8H3v-4l2-2h3v-2l5-4z',
  camera: 'M3 7h13v11H3z M16 11l5-3v9l-5-3',
  check: 'M4 12l5 5L20 6',
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M12 11v5 M12 7v.5',
  editor: 'M3 17 17 3l4 4-14 14H3z M14 6l4 4 M12 21h9',
  seek: 'M2 12h18 M12 3l9 9-9 9 M3 5l7 7-7 7',
  trash: 'M4 7h16 M8 7V4h8v3 M6 7l1 14h10l1-14 M10 11v6 M14 11v6',
  eye: 'M2 12q10-16 20 0-10 16-20 0 M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  archive: 'M3 4h18v5H3z M5 9v11h14V9 M10 13h4',
  skip: 'M4 5l11 7-11 7z M19 5v14',
  repeat: 'M11 5a8 8 0 1 1-7 7 M11 2l-3 3 3 3 M11 10l4 2-4 2z',
  fullscreen: 'M3 9V3h6 M15 3h6v6 M21 15v6h-6 M9 21H3v-6',
  window: 'M9 3v6H3 M15 3v6h6 M9 21v-6H3 M15 21v-6h6',
};
function glyph(key) {
  const solid = ['pause', 'play', 'speed', 'power', 'stop'].includes(key);
  return (
    '<svg viewBox="0 0 24 24" fill="' +
    (solid ? 'currentColor' : 'none') +
    '" stroke="currentColor" stroke-width="' +
    (solid ? 1 : 1.9) +
    '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
    paths[key] +
    '"/></svg>'
  );
}
const icon = key => '<i>' + glyph(key) + '</i>';
for (const el of document.querySelectorAll('[data-icon]')) el.innerHTML = glyph(el.dataset.icon);
