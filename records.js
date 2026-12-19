'use strict';

function standScore() {
  const { kind, cleared, wave } = game.story;
  if (kind !== 'survival' || cleared == null) return null;
  // A partner can keep fighting after this player chooses to withdraw.
  return game.teams[seat].standExit ?? { cleared, wave, time: game.time };
}
const wavesCleared = n => currency(n) + (n === 1 ? ' wave cleared' : ' waves cleared');
const recordLabel = v => (v.cleared != null ? wavesCleared(v.cleared) : v.win ? 'Victory' : 'Defeat');
function recordStand(score) {
  const key = game.story.coop ? 'coop' : 'solo';
  const best = profile.lastStand[key];
  if (!score.cleared || (best && score.cleared < best.cleared)) return;
  if (score.cleared === best?.cleared && Math.floor(score.time) <= Math.floor(best.time)) return;
  profile.lastStand[key] = score;
  game.newBest = true;
}
function standBest(coop) {
  const best = profile.lastStand[coop ? 'coop' : 'solo'];
  const label = coop ? 'Co-op best' : 'Solo best';
  return best ? label + ' · ' + wavesCleared(best.cleared) + ' · ' + timing(best.time) : label + ' · No score yet';
}
function standSummary(score) {
  const reached = score.wave ? 'Reached wave ' + currency(score.wave) : 'Before the first wave';
  const best = game.newBest ? icon('star') + 'New personal best' : standBest(game.story.coop);
  return `<div class="stand-stats"><b>${reached} · Held for ${timing(score.time)}</b>
    ${replay ? '' : '<span class="gold">' + best + '</span>'}</div>`;
}

// Index is the corresponding enamel insignia in the art sheet.
const commendations = [
  ['River Oath', 'Complete Act I of The Jade Mandate.', () => [0, 1, 2, 3].every(i => profile.completed[i])],
  ['Broken Seal', 'Complete Act II of The Jade Mandate.', () => [4, 5, 6, 7].every(i => profile.completed[i])],
  ['Eight Stars', 'Complete all eight bonus objectives.', () => missions.every((m, i) => profile.completed[i]?.bonus)],
  ['Pathfinder', 'Finish field training.', () => game.options.training],
  ['First Light', 'Win a battle outside training.', () => !game.options.training],
  ['Conduit', 'Win a Grid control match.', () => game.story.kind === 'control'],
  [
    'Unbroken',
    'Clear ten waves in one Last Stand.',
    () => game.story.kind === 'survival' && (wonBattle() || standScore()?.cleared >= 10),
  ],
  [
    'Six Voices',
    'Win with all six Shanhe and Meridian commanders.',
    () => cast.slice(0, 6).every((c, id) => profile.leaders[id]),
  ],
  ['Broken Appetite', 'Defeat Taotie.', () => game.story.kind === 'raid' && !game.story.water],
  ['Still Waters', 'Defeat Xuanwu.', () => game.story.kind === 'raid' && game.story.water],
  [
    'Common Cause',
    'Win alongside a human ally.',
    () => game.teams.some(t => t.human && t.id !== seat && game.allied(t.id, seat)),
  ],
  [
    'Lionheart',
    'Beat a Brutal computer in a duel.',
    () =>
      !game.mission &&
      !game.options.province &&
      !cooperative(game.options.mode) &&
      game.options.format === 'duel' &&
      game.teams[1].difficulty === 'brutal' &&
      !game.options.humans?.includes(1),
  ],
];
function awardHonors() {
  const win = wonBattle();
  if (win && !game.options.training) profile.leaders[game.teams[seat].commander] = true;
  game.earned = [];
  commendations.forEach(([, , qualifies], i) => {
    // Only Unbroken can be earned when the last allied headquarters falls.
    if ((win || i === 6) && !profile.honors[i] && qualifies()) {
      profile.honors[i] = Date.now();
      game.earned.push(i);
    }
  });
}
function battleHonors() {
  if (!game.earned?.length) return '';
  return (
    '<div class="awards">' +
    game.earned
      .map(
        i =>
          '<div title="' +
          commendations[i][1] +
          '">' +
          figure('medals ' + i, 144) +
          '<div><small>New honor</small><b>' +
          commendations[i][0] +
          '</b></div></div>'
      )
      .join('') +
    '</div>'
  );
}
function honorRoll() {
  const honors = commendations
    .map(([name, goal], i) => {
      const when = profile.honors[i];
      const progress =
        i < 2
          ? Object.keys(profile.completed).filter(k => Math.floor(+k / 4) === i).length + ' / 4'
          : i === 2
            ? Object.values(profile.completed).filter(w => w.bonus).length + ' / 8'
            : i === 7
              ? cast.slice(0, 6).filter((_, id) => profile.leaders[id]).length + ' / 6'
              : '';
      const status = when ? new Date(when).toLocaleDateString() : progress || 'Locked';
      return (
        '<article class="' +
        (when ? 'earned' : 'pending') +
        '">' +
        figure('medals ' + i, 216) +
        '<div><small>' +
        icon(when ? 'star' : 'lock') +
        status +
        '</small><b>' +
        name +
        '</b><p>' +
        goal +
        '</p></div></article>'
      );
    })
    .join('');
  const records = missions
    .map((m, i) => {
      const clear = profile.completed[i];
      return (
        '<div><b>' +
        icon(clear?.bonus ? 'star' : clear ? 'check' : missionUnlocked(i) ? 'play' : 'lock') +
        m.name +
        '</b><span>' +
        (diffOptions[clear?.difficulty] || '—') +
        '</span><b>' +
        (clear ? timing(clear.time) : '—') +
        '</b></div>'
      );
    })
    .join('');
  return (
    '<div class="cap"><b>Commendations</b><small>' +
    Object.keys(profile.honors).length +
    ' / ' +
    commendations.length +
    ' earned</small></div><div class="medals">' +
    honors +
    '</div>' +
    '<div class="cap"><b>Campaign records</b><small>Highest difficulty · Best time</small></div><div class="personal-bests">' +
    records +
    '</div>'
  );
}

function battleReport() {
  const el = $('strength'),
    ctx = el.getContext('2d'),
    rows = game.history;
  const armies = [...screenEl.querySelectorAll('[data-army]')],
    metrics = [...screenEl.querySelectorAll('.metrics button')];
  let stat = 0,
    focus = seat,
    cursor = rows.length - 1;
  const l = 94,
    r = 841,
    b = 239,
    h = 205;
  const x = row => l + ((r - l) * row.at) / (game.time || 1);
  const ink = '#a8bac8';
  function draw() {
    const values = rows.flatMap(row => row.values.map(v => v[stat]));
    const max = Math.max(4, ...values);
    const scale = 10 ** Math.max(0, Math.floor(Math.log10(max / 4)));
    const ceiling = 4 * scale * Math.ceil(max / (4 * scale));
    const y = value => b - (h * value) / ceiling;
    ctx.clearRect(0, 0, el.width, el.height);
    ctx.font = '700 22px Chakra,sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'right';
    ctx.fillStyle = ink;
    for (let i = 0; i <= 4; i++) {
      const v = (ceiling * i) / 4;
      line(ctx, l, y(v), r, y(v), '#a6c4d934', 1.5);
      ctx.fillText(v >= 10000 ? v / 1000 + 'k' : currency(v), l - 14, y(v));
    }
    const sample = rows[cursor],
      cx = x(sample),
      labelX = clamp(cx, l, r - 12);
    ctx.textAlign = 'center';
    for (let i = 0; i <= 4; i++) {
      const tx = l + (i * (r - l)) / 4;
      if (Math.abs(tx - labelX) > 93) ctx.fillText(timing((game.time * i) / 4), tx, b + 39);
    }
    line(ctx, cx, 20, cx, b + 9, '#eff6ff99', 2);
    ctx.fillStyle = '#fff';
    ctx.fillText(timing(sample.at), labelX, b + 39);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    for (const t of [...game.teams].sort((a, b) => (a.id === focus) - (b.id === focus))) {
      const id = t.id,
        color = armyColor(game, id, seat),
        value = sample.values[id][stat];
      ctx.beginPath();
      for (const row of rows) ctx.lineTo(x(row), y(row.values[id][stat]));
      ctx.strokeStyle = color;
      ctx.lineWidth = id === focus ? 5 : 3;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, y(value), id === focus ? 8 : 6, 0, 2 * Math.PI);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = '#0b1421';
      ctx.lineWidth = 2;
      ctx.stroke();
      armies[id].querySelector('b').textContent = currency(value);
    }
    el.setAttribute('aria-valuenow', cursor);
    el.setAttribute(
      'aria-valuetext',
      timing(sample.at) + ', ' + metrics[stat].textContent + ', ' + armies.map(a => a.textContent).join(', ')
    );
  }
  function inspect(id) {
    focus = id;
    const t = game.teams[id];
    $('report-name').innerHTML = (id === seat ? 'You' : armyName(t)) + ' · ' + factions[t.side].short;
    const data = [
      ['Time', timing(game.time)],
      ['Mined', currency(t.mined)],
      ['Trained', t.trained],
      ['Destroyed', t.kills],
      ['Lost', t.lost],
      ['Captured', t.captured],
    ];
    $('totals').innerHTML = data.map(([k, v]) => '<div><small>' + k + '</small><b>' + v + '</b></div>').join('');
    armies.forEach((a, i) => a.setAttribute('aria-pressed', i === id));
    draw();
  }
  for (const a of armies) a.onclick = () => inspect(+a.dataset.army);
  for (const m of metrics)
    m.onclick = () => {
      stat = +m.dataset.value;
      metrics.forEach((a, i) => a.setAttribute('aria-pressed', i === stat));
      draw();
    };
  el.setAttribute('aria-valuemin', '0');
  el.setAttribute('aria-valuemax', rows.length - 1);
  el.onpointerdown = el.onpointermove = e => {
    const u = el.getBoundingClientRect(),
      pos = ((e.clientX - u.left) * el.width) / u.width;
    const k = rows.reduce((best, row, i) => (Math.abs(pos - x(row)) < Math.abs(pos - x(rows[best])) ? i : best), 0);
    if (cursor !== k) {
      cursor = k;
      draw();
    }
  };
  el.onkeydown = e => {
    const next = { ArrowLeft: cursor - 1, ArrowRight: cursor + 1, Home: 0, End: rows.length - 1 }[e.key];
    if (next != null) {
      e.preventDefault();
      cursor = clamp(next, 0, rows.length - 1);
      draw();
    }
  };
  inspect(seat);
}
