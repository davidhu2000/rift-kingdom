'use strict';

const commandCard = $('command-card');

function focusCommander() {
  const t = game.teams[seat];
  if (t.out || !t.heroId) return;
  const hero = garrisonOrCommander(t);
  if (!hero) return focusAt(t.home);
  select([hero]);
  focusAt(hero);
  aside.classList.remove('open');
}
function garrisonOrCommander(t) {
  const u = game.get(t.heroId);
  return u?.inside ? game.get(u.inside) : u;
}

function armSkill(slot) {
  const t = game.teams[seat];
  if (replay || t.out || !t.heroId) return;
  const { error } = aimSkill(game, t, slot);
  if (error) return failure(error);
  const previous = ui.power?.slot;
  cancelMode();
  if (previous === slot) return;
  const hero = game.get(t.heroId);
  if (!view.onScreen(hero, 0)) focusAt(hero);
  ui.power = { slot };
  aside.classList.remove('open');
  showMode(legends[t.commander][slot].name + (slot === 2 ? ' · Aim at enemies' : ' · Choose target'));
  audio.speak('hero' + hero.legend + (4 + slot));
  updateCommandCard(t);
}

commandCard.onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.skill != null) armSkill(+b.dataset.skill);
  else if (b.id === 'scrap') {
    cancelMode();
    tab('market');
  } else focusCommander();
};

function updateCommandCard(t) {
  commandCard.hidden = !t.heroId || t.out || !!replay;
  if (commandCard.hidden) return;
  const hero = game.get(t.heroId),
    rank = hero?.rank ?? t.heroRank ?? 0;
  const index = t.commander,
    name = cast[index][0],
    skills = legends[index].slice(0, t.skillReady.length),
    kit = skills.length === 3 && fieldKits[index];
  const layout = index + '-' + skills.length;
  if (commandCard.dataset.leader !== layout) {
    commandCard.dataset.leader = layout;
    commandCard.classList.toggle('has-attack', !!kit);
    commandCard.innerHTML = `<button id="command-face" aria-label="Select ${name}">${figure('cast ' + index, 128)}<kbd>0</kbd><em></em></button>
      <div class="command-name"><b>${name}</b><small></small>
      ${t.side === 2 ? '<button id="scrap" aria-label="Open Black Market" data-tip="Black Market · Shift + B|Keep your captain, Caravan or surface vehicles within 155 of a wreck to collect scrap. Wrecks last 45 seconds.">' + icon('mine') + '<span></span></button>' : ''}</div>
      ${skills.map((d, i) => `<button class="technique" aria-label="${d.name}" data-skill="${i}">${icon(d.icon)}<b>${d.name}</b><kbd>⇧${skillKeys[i]}</kbd><em></em></button>`).join('')}
      ${kit ? `<div class="auto-talent" data-tip="${kit.name} · Automatic|${kit.desc}|Every ${kit.cooldown}s · ${kit.mount} · Speed ${kit.speed} · Range ${kit.range}">${icon(kit.icon)}<b>${kit.name}</b><span>${kit.summary}</span><em></em></div>` : ''}`;
    drawAssets(commandCard);
  }
  const unavailable = !hero || hero.inside || hero.disabled > game.time;
  if (unavailable && ui.power?.slot != null) cancelMode();
  const countdown = Math.ceil(t.heroReturn - game.time);
  const status = !hero
    ? game.story.kind === 'convoy'
      ? 'Evacuated'
      : countdown > 0
        ? 'Returns ' + countdown + 's'
        : 'Deploy HQ'
    : hero.inside
      ? 'On board'
      : hero.disabled > game.time
        ? 'Disabled'
        : rankName[rank] + (rank < 3 ? ' · ' + t.valor + '/' + rankTargets[rank] : '');
  const face = $('command-face');
  face.dataset.tip =
    name +
    ' · 0|' +
    status +
    '|Earn 2 points per kill and 1 for nearby victories. Each rank widens skills by 8% and shortens recharge by 10%.';
  face.style.setProperty('--hp', (hero ? (100 * hero.hp) / hero.max : 0) + '%');
  face.classList.toggle('down', !hero);
  face.setAttribute('aria-pressed', !!hero && ui.selected.has(hero.id));
  commandCard.querySelector('small').textContent = status;
  if (kit) {
    const bar = commandCard.querySelector('.auto-talent');
    const recent = hero?.lastTalent && game.time - hero.lastTalent.at < 1.35;
    const left = Math.ceil(hero?.specialReady - game.time);
    bar.querySelector('em').textContent = unavailable ? 'OFF' : recent ? 'ACTIVE' : left > 0 ? left + 's' : 'AUTO';
    bar.classList.toggle('active', !!recent && !unavailable);
  }
  if (t.side === 2) {
    $('scrap').querySelector('span').textContent = t.scrap + ' scrap';
    if (ui.tab === 'market') $('category-title').querySelector('small').textContent = t.scrap + ' scrap';
  }
  for (const button of commandCard.querySelectorAll('[data-skill]')) {
    const slot = +button.dataset.skill,
      d = skills[slot];
    const remaining = Math.max(0, t.skillReady[slot] - game.time),
      cooldown = skillCooldown(d, rank);
    button.disabled = !!unavailable;
    button.dataset.tip =
      d.name +
      ' · Shift + ' +
      skillKeys[slot] +
      '|' +
      d.desc +
      '|Range ' +
      d.range +
      (d.shape === 'line' || d.shape === 'fan' ? ' · Half-width ' : ' · Radius ') +
      skillRadius(d, rank) +
      ' · ' +
      cooldown +
      's recharge';
    button.setAttribute('aria-pressed', ui.power?.slot === slot);
    button.classList.toggle('cooling', remaining > 0);
    button.querySelector('em').textContent = remaining > 0 ? Math.ceil(remaining) + 's' : '';
    button.style.setProperty('--charge', Math.max(0, 100 * (1 - remaining / cooldown)) + '%');
  }
}

function previewSkill(ctx, g, slot, p) {
  const t = g.teams[seat],
    hero = g.get(t.heroId);
  if (!hero) return;
  const spec = legends[t.commander][slot],
    radius = skillRadius(spec, hero.rank),
    s = 1 / view.scale;
  const { error, party, site, spots } = aimSkill(g, t, slot, p);
  const color = error ? '#ff7063' : '#81f5db';
  ctx.save();
  ctx.setLineDash([8 * s, 6 * s]);
  oval(ctx, hero.x, hero.y, spec.range, spec.range, '#86e7e50c', '#85efffc2', 1.6 * s);
  if (p) {
    line(ctx, hero.x, hero.y, p.x, p.y, color, 1.4 * s);
    ctx.setLineDash([]);
    const center = spec.kind === 'charge' ? hero : p;
    if ((spec.shape === 'line' || spec.shape === 'fan') && !near(hero, p, 1)) {
      const len = dist(hero, p),
        x = ((p.y - hero.y) / len) * radius,
        y = ((hero.x - p.x) / len) * radius;
      const start =
        spec.shape === 'fan'
          ? [[hero.x, hero.y]]
          : [
              [hero.x - x, hero.y - y],
              [hero.x + x, hero.y + y],
            ];
      shape(ctx, [...start, [p.x + x, p.y + y], [p.x - x, p.y - y]], color + '29', color, 2 * s);
    } else oval(ctx, center.x, center.y, radius, radius, color + '29', color, 2 * s);
    oval(ctx, p.x, p.y, s * 6, s * 6, color, '#101c21', 2 * s);
    if (site) oval(ctx, site.x, site.y, types.redoubt.width / 2, types.redoubt.width / 3, color + '52', color, 2 * s);
    for (const u of party || spots || []) {
      const r = (u.radius || 11) + 4 * s;
      oval(ctx, u.x, u.y, r, r * 0.68, null, color, 1.7 * s);
    }
    if (error) {
      const pad = Math.min(view.w / 2, error.length * 4.3 + 12);
      const x = clamp(p.x, view.left + pad * s, view.left + (view.w - pad) * s);
      label(ctx, error, x, Math.max(view.top + 20 * s, p.y - 23 * s), color, 14 * s);
    }
  }
  ctx.restore();
}
