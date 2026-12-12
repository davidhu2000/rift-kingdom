'use strict';

// Each sequence starts over the objective and cuts to a live view of the landing zone.
// Flights belong to the renderer only. The simulation and its random stream stay at frame zero.
const slates = [
  ['River Clinic', '06:21', 'dropship'],
  ['Salt miners’ depot', '08:45', 'dropship'],
  ['Nine Banners blockade', '11:18', 'fighter'],
  ['Seizure spires', '05:52', 'fighter'],
  ['Council wells', '16:07', 'dropship'],
  ['Provincial archive', '22:41', 'fighter'],
  ['Evacuation runway', '03:26', 'dropship'],
  ['Mandate core', '04:54', 'dropship'],
];
let intro = null;
const blankInput = { selected: new Set(), hover: null };
function openSequence() {
  const id = game.options.mission,
    m = game.mission;
  const [site, local, craft] = slates[id],
    [speaker, words] = m.start;
  const story = game.story;
  const target = story.vent || game.get(story.depot || story.targets[0]) || objective(game).target;
  const overlay = $('cinema');
  overlay.style.setProperty('--team', factions[game.teams[0].side].color);
  intro = {
    age: 0,
    site,
    craft,
    target: point(target),
    home: point(game.teams[0].home),
    cut: false,
    voiced: false,
    duration: Math.max(7.2, cues['start' + id][1] + 2),
  };
  overlay.innerHTML =
    '<div class="movie-bar"><small>' +
    icon('location') +
    game.arena.name +
    ' &nbsp; / &nbsp; ' +
    local +
    ' local</small><button aria-label="Skip introduction">Skip ' +
    icon('skip') +
    '</button></div>' +
    '<div class="movie-title"><small>' +
    factions[game.teams[0].side].short +
    ' · Operation ' +
    pad(id + 1) +
    '</small><h2>' +
    m.name +
    '</h2><b>' +
    site +
    '</b></div>' +
    '<div class="movie-bottom">' +
    (settings.subtitles ? '<p><strong>' + cast[speaker][0] + '</strong> ' + words + '</p>' : '') +
    '<div></div></div><div class="fade"></div>';
  overlay.querySelector('button').onclick = closeSequence;
  overlay.hidden = false;
  document.body.classList.add('film');
  view.scene = [];
  view.resize();
  view.fogAt = -1;
}
function closeSequence() {
  if (!intro) return;
  intro = null;
  view.scene = null;
  view.effects = [];
  view.scars = [];
  view.fogAt = -1;
  $('cinema').hidden = true;
  $('cinema').replaceChildren();
  document.body.classList.remove('film');
  view.resize();
  view.home();
  resetInput();
  audio.stopVoice();
  audio.play('select');
  lastFrame = performance.now();
  view.render(game, ui, 0);
}
function formationFlyby(s, g, elapsed) {
  const side = g.teams[0].side,
    flight = view.scene;
  const span = Math.max(770, view.w / view.scale);
  if (!flight.length)
    for (let i = 0; i < 3; i++) {
      const type = i ? 'fighter' : s.craft,
        w = types[type].width * (i ? 1.05 : 1.3);
      flight.push({
        id: 10000 + i,
        type,
        team: 0,
        side,
        domain: 'air',
        facing: 1,
        width: w,
        radius: 0.33 * w,
        hp: 1,
        max: 1,
        progress: 1,
        hitAt: -100,
        disabled: 0,
        moving: true,
        route: [],
      });
    }
  const x = view.x + (elapsed * 0.38 - 0.56) * span,
    y = view.y - 43 + (elapsed - 1.4) * span * 0.137;
  for (let i = 0; i < flight.length; i++) {
    const u = flight[i];
    u.x = x - (i === 1 ? 58 : i === 2 ? 130 : 0);
    u.y = y + (i === 1 ? -108 : i === 2 ? 60 : 0) + 8 * Math.cos(elapsed + i * 2);
    u.dest = { x: u.x + 110, y: u.y + 38 };
    u.heading = 0.34;
  }
}
function filmFrame(dt) {
  const s = intro;
  if (document.hidden) return;
  s.age += dt;
  if (s.age >= s.duration) {
    closeSequence();
    return;
  }
  if (!s.voiced && s.age >= 0.65) {
    s.voiced = true;
    audio.speak('start' + game.options.mission, 5);
  }
  const overlay = $('cinema'),
    cut = s.duration * 0.52,
    age = s.age;
  if (!s.cut && age >= cut) {
    s.cut = true;
    overlay.querySelector('.movie-title b').textContent =
      game.story.kind === 'dawn' ? 'Shen Bo’s relief flight' : 'Deployment zone';
    audio.play('flyby');
  }
  const local = s.cut ? age - cut : age,
    progress = local / (s.cut ? s.duration - cut : cut);
  const focus = s.cut ? s.home : s.target;
  const scale = s.cut ? 1.24 - progress * 0.24 : 1.16 + progress * 0.21;
  view.scale = Math.max(view.normal * scale, view.w / WIDTH, view.h / HEIGHT);
  view.center(
    focus.x + (s.cut ? -26 + progress * 135 : 95 - progress * 91),
    focus.y + (s.cut ? -62 + 72 * progress : 46 - progress * 75)
  );
  if (s.cut) formationFlyby(s, game, local);
  const opacity = 1 - Math.min(1, age / 0.45, Math.abs(age - cut) / 0.28, (s.duration - age) / 0.26);
  overlay.querySelector('.fade').style.opacity = opacity;
  overlay.querySelector('.movie-bottom div').style.transform = 'scaleX(' + age / s.duration + ')';
  view.render(game, blankInput, dt);
}
window.addEventListener(
  'keydown',
  e => {
    if (!intro) return;
    if (['Escape', 'Enter', ' '].includes(e.key)) {
      e.preventDefault();
      if (!e.repeat) closeSequence();
    }
    e.stopImmediatePropagation();
  },
  true
);
