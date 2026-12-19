'use strict';

// Shared maps store only coordinates on an original theater, in atlas pixels.
const palette = {
  move: ['Move', 'select', 'Drag bases or sites. Right-click any site to erase it.'],
  deposits: ['Crystals', 'ore', 'Place a crystal seam on open ground. Keep one near every base.'],
  uplinks: ['Uplink', 'uplink', 'Capture with engineers to score in Grid control.'],
  pumps: ['Pump', 'pump', 'Generates income for its owner.'],
  depots: ['Depot', 'depot', 'An expansion site that repairs nearby units.'],
  houses: ['Garrison', 'house', 'Infantry can occupy a tenement.'],
  crates: ['Supply', 'crate', 'Supply crates respawn at these sites when enabled.'],
  rocks: ['Ridge', 'rock', 'Paint rock formations to block movement.'],
  groves: ['Grove', 'fir', 'Paint dense trees to divert ground routes.'],
  erase: ['Erase', 'trash', 'Drag to remove sites and obstacles. Bases can be moved.'],
};
const layoutDefaults = (map, n) => {
  const arena = arenaFor({ ...battleSetup, map, layout: null });
  const data = { version: 1, name: arena.name + ' · Custom', map, starts: arena[n === 2 ? 'spawns' : 'teams'] };
  for (const key of landscapeFields) data[key] = arena[key] || [];
  return structuredClone(data);
};
const fileLimit = 32768;
function parseLayout(text) {
  const invalid = 'Choose a Rift Kingdom map exported from the workshop.';
  if (text.length > fileLimit) throw Error(invalid);
  let raw;
  try {
    raw = JSON.parse(text);
  } catch {
    throw Error(invalid);
  }
  if (
    raw?.version !== 1 ||
    typeof raw.map !== 'string' ||
    !Object.hasOwn(maps, raw.map) ||
    typeof raw.name !== 'string' ||
    ![2, 4].includes(raw.starts?.length)
  )
    throw Error(invalid);
  const out = { version: 1, map: raw.map, name: raw.name.trim().slice(0, 32) };
  for (const key of ['starts', ...landscapeFields]) {
    const pts = raw[key];
    if (!Array.isArray(pts) || pts.length > layoutLimit(key)) throw Error(invalid);
    for (const p of pts) {
      if (
        !Array.isArray(p) ||
        p.length !== 2 ||
        !p.every(Number.isInteger) ||
        p[0] < 12 ||
        p[0] > 1524 ||
        p[1] < 12 ||
        p[1] > 1012
      )
        throw Error(invalid);
    }
    out[key] = pts;
  }
  return out;
}
const layoutLimit = key => (['groves', 'rocks'].includes(key) ? 96 : key === 'starts' ? 4 : 24);
const layoutDistance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const openLand = (m, [x, y]) => makeTerrain(m)[indexAt(2 * x, 2 * y)] === 0;
function inspectLayout(layout) {
  if (!layout.name.trim()) return 'Name your battlefield.';
  if (!layout.uplinks.length) return 'Add at least one uplink for Grid control.';
  const { map, starts } = layout;
  for (const key of ['starts', ...landscapeFields]) {
    if (layout[key].some(p => !openLand(map, p))) return 'Place all sites on clear land.';
  }
  for (const [i, start] of starts.entries()) {
    if (starts.some((p, j) => i !== j && layoutDistance(p, start) < 295)) return 'Leave more room between bases.';
    if (!layout.deposits.some(p => layoutDistance(p, start) <= 310))
      return 'Place crystals closer to base ' + (i + 1) + '.';
    if (layout.deposits.some(p => layoutDistance(p, start) < 68))
      return 'Move crystals away from base ' + (i + 1) + '.';
  }
  // A real deployment catches tight sites, split coasts and blocked routes.
  const format = starts.length === 2 ? 'duel' : 'teams';
  let g;
  try {
    g = new Match({ map, format, layout, start: 'fortress', seed: 5 });
  } catch {
    return 'Too little open ground. Move a base or remove nearby obstacles.';
  }
  for (const t of g.teams) {
    const label = 'Base ' + (t.id + 1);
    if (dist(t.home, worldPoint(starts[t.id])) > 96) return label + ' needs more room on land.';
    const miner = g.list(t.id, 'harvester')[0],
      ore = g.ore.find(o => o.id === miner.deposit);
    if (!g.nav.path(miner, ore).length || !g.nav.path(miner, g.list(t.id, 'refinery')[0]).length)
      return label + ' needs a clear path to its refinery and crystals.';
    if (maps[map].islands) {
      if (dist(t.home, g.list(t.id, 'dock')[0]) > 630) return label + ' needs a nearby shore.';
    } else if (!g.nav.path(t.home, g.teams[(t.id + 1) % g.teams.length].home).length)
      return label + ' is cut off. Leave a route across the map.';
  }
  return '';
}

const workshop = {
  layouts() {
    return recall('layouts', []);
  },
  open() {
    this.back = screenPage;
    const o = battleSetup;
    this.map = arenaFor(o).custom ? structuredClone(o.layout) : layoutDefaults(o.map, launchSlots(o.format));
    this.tool = 'move';
    this.mirror = false;
    this.showLimits = false;
    this.undo = [];
    this.redo = [];
    this.show();
  },
  show() {
    const m = this.map;
    const shelf = this.layouts()
      .map((a, i) => '<option value="' + i + '">' + escapeText(a.name) + ' · ' + a.starts.length + 'P</option>')
      .join('');
    const tiles = Object.entries(palette)
      .map(
        ([key, [name, pic]]) =>
          '<button data-brush="' +
          key +
          '" aria-pressed="' +
          (key === this.tool) +
          '">' +
          (key === 'move' || key === 'erase' ? icon(pic) : unitPicture(pic, 0, 96, 78)) +
          '<span>' +
          name +
          '</span></button>'
      )
      .join('');
    renderScreen(
      'workshop',
      heading('Workshop', 'Battlefield editor') +
        '<div class="shell-content workshop"><section class="draft"><div class="cap"><b>' +
        maps[m.map].name +
        '</b><small>' +
        m.starts.length +
        ' armies</small></div>' +
        '<canvas id="blueprint" width="1536" height="1024" aria-label="Map editor. Drag to move the numbered bases."></canvas>' +
        '<div class="edit-bar"><button data-edit="undo">' +
        icon('back') +
        'Undo</button><button data-edit="redo">' +
        icon('next') +
        'Redo</button>' +
        '<button data-edit="limits" aria-pressed="' +
        this.showLimits +
        '">' +
        icon('eye') +
        'Terrain</button><button data-edit="mirror" aria-pressed="' +
        this.mirror +
        '">' +
        icon('copy') +
        'Mirror</button></div>' +
        '<p id="draft-hint" role="status"></p></section><section class="kit">' +
        '<div class="cap"><b>Layout</b><button data-edit="reset">' +
        icon('restart') +
        'Reset</button></div>' +
        '<input id="draft-name" aria-label="Layout name" maxlength="32" value="' +
        escapeText(m.name) +
        '">' +
        '<div class="palette">' +
        tiles +
        '</div>' +
        '<select aria-label="Saved maps" id="draft-shelf"><option value="">Load saved layout</option>' +
        shelf +
        '</select>' +
        '<div class="edit-bar"><button data-edit="import">' +
        icon('load') +
        'Import</button><button data-edit="export">' +
        icon('save') +
        'Export</button></div>' +
        '<input type="file" id="draft-file" accept=".json,application/json" hidden><button class="cta" data-edit="apply">Save and use' +
        icon('check') +
        '</button>' +
        '</section></div>'
    );
    this.bind();
    this.hint();
    this.paint();
  },
  leave() {
    this.drag = null;
    renderScreen(this.back);
  },
  hint(warning = '') {
    $('draft-hint').textContent = warning || palette[this.tool][2];
    $('draft-hint').classList.toggle('warn', !!warning);
  },
  snapshot() {
    return JSON.stringify(this.map);
  },
  checkpoint(old) {
    if (old === this.snapshot()) return;
    this.undo.push(old);
    if (this.undo.length > 50) this.undo.shift();
    this.redo = [];
  },
  restore(record) {
    this.map = record;
    this.drag = null;
    this.show();
  },
  edit(key) {
    const m = this.map;
    if (key === 'apply' || key === 'export') {
      m.name = m.name.trim();
      const error = inspectLayout(m);
      if (error) {
        this.hint(error);
        toast(error);
        return;
      }
      if (key === 'export') {
        const a = document.createElement('a');
        const href = URL.createObjectURL(new Blob([this.snapshot()], { type: 'application/json' }));
        a.href = href;
        a.download = (m.name.replace(/[^a-z0-9]+/gi, '-') || 'Rift Kingdom') + '.rift-kingdom.json';
        a.click();
        setTimeout(() => URL.revokeObjectURL(href), 1500);
        return;
      }
      const shelf = this.layouts().filter(a => a.name !== m.name);
      if (!remember('layouts', [m, ...shelf].slice(0, 16)))
        toast('Storage unavailable. Export a copy to keep this layout.');
      battleSetup.layout = structuredClone(m);
      battleSetup.map = m.map;
      if (m.starts.length !== launchSlots(battleSetup.format))
        battleSetup.format = m.starts.length === 4 ? 'teams' : 'duel';
      if (this.back === 'host' && cooperative(battleSetup.mode) && m.starts.length === 2) battleSetup.mode = 'conquest';
      remember('skirmish', battleSetup);
      this.leave();
      return;
    }
    if (key === 'mirror' || key === 'limits') {
      const prop = key === 'mirror' ? 'mirror' : 'showLimits';
      this[prop] = !this[prop];
      document.querySelector('[data-edit="' + key + '"]').setAttribute('aria-pressed', this[prop]);
      this.hint(key === 'mirror' && this.mirror ? 'Mirror on. New sites repeat at the opposite corner.' : '');
    } else if (key === 'undo' || key === 'redo') {
      const source = this[key];
      if (!source.length) return;
      (key === 'undo' ? this.redo : this.undo).push(this.snapshot());
      this.restore(JSON.parse(source.pop()));
      return;
    } else if (key === 'reset') {
      const old = this.snapshot();
      this.map = layoutDefaults(m.map, m.starts.length);
      this.checkpoint(old);
      this.show();
      return;
    } else if (key === 'import') {
      $('draft-file').click();
      return;
    }
    this.paint();
  },
  bind() {
    const canvas = $('blueprint');
    $('draft-name').oninput = e => (this.map.name = e.target.value);
    $('draft-shelf').onchange = e => {
      if (e.target.value === '') return;
      this.undo.push(this.snapshot());
      this.redo = [];
      this.restore(this.layouts()[e.target.value]);
    };
    $('draft-file').onchange = async e => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        if (file.size > fileLimit) throw Error('Map file too large.');
        const data = parseLayout(await file.text());
        if (screenPage !== 'workshop') return;
        this.undo.push(this.snapshot());
        this.redo = [];
        this.restore(data);
        toast('Layout imported');
      } catch (err) {
        this.hint(err.message);
        toast(err.message);
      }
      e.target.value = '';
    };
    for (const b of screenEl.querySelectorAll('[data-edit]')) b.onclick = () => this.edit(b.dataset.edit);
    for (const b of screenEl.querySelectorAll('[data-brush]'))
      b.onclick = () => {
        this.tool = b.dataset.brush;
        for (const el of b.parentNode.children) el.setAttribute('aria-pressed', el === b);
        this.hint();
        this.paint();
      };
    const grid = e => {
      const r = canvas.getBoundingClientRect();
      return [
        clamp(Math.round(((e.clientX - r.left) * 1536) / r.width), 12, 1524),
        clamp(Math.round(((e.clientY - r.top) * 1024) / r.height), 12, 1012),
      ];
    };
    canvas.oncontextmenu = e => e.preventDefault();
    canvas.onpointerdown = e => {
      if (this.drag) return;
      const p = grid(e),
        key = e.button === 2 ? 'erase' : this.tool;
      const hit = this.pick(p);
      if (key === 'move' && !hit) {
        this.hint('Drag a numbered base or an existing site.');
        return;
      }
      canvas.setPointerCapture(e.pointerId);
      this.drag = { id: e.pointerId, key, hit, old: this.snapshot() };
      this.applyBrush(p, true);
    };
    canvas.onpointermove = e => {
      if (this.drag?.id === e.pointerId) this.applyBrush(grid(e));
      else if (!this.drag && e.pointerType === 'mouse') this.paint(grid(e));
    };
    canvas.onpointerup = canvas.onpointercancel = e => {
      if (this.drag?.id !== e.pointerId) return;
      this.checkpoint(this.drag.old);
      this.drag = null;
      this.paint();
    };
    canvas.onpointerleave = () => {
      if (!this.drag) this.paint();
    };
  },
  pick(p) {
    let hit = null,
      best = 42;
    for (const key of ['starts', ...landscapeFields])
      this.map[key].forEach((q, i) => {
        const d = layoutDistance(p, q);
        if (d < best) {
          hit = { key, i };
          best = d;
        }
      });
    return hit;
  },
  applyBrush(p, down = false) {
    const m = this.map,
      { key, hit } = this.drag;
    const stroke = key === 'groves' || key === 'rocks';
    if (!down && !stroke && !['erase', 'move'].includes(key)) return;
    this.hint();
    for (const pos of this.mirror && key !== 'move' ? [p, [1536 - p[0], 1024 - p[1]]] : [p]) {
      if (key === 'erase') {
        const obj = this.pick(pos);
        if (obj && obj.key !== 'starts') m[obj.key].splice(obj.i, 1);
        continue;
      }
      if (!openLand(m.map, pos)) {
        this.hint('Choose open ground. Toggle Terrain to see obstacles.');
        continue;
      }
      if (key === 'move') {
        m[hit.key][hit.i] = pos;
        continue;
      }
      if (m[key].length >= layoutLimit(key)) {
        this.hint('Placement limit reached for this brush.');
        continue;
      }
      const other = this.pick(pos);
      if (other && (!stroke || layoutDistance(pos, m[other.key][other.i]) < 32)) continue;
      m[key].push(pos);
    }
    this.paint(p);
  },
  paint(cursor) {
    const m = this.map,
      ctx = $('blueprint').getContext('2d');
    ctx.drawImage(pictures[m.map], 0, 0, 1536, 1024);
    ctx.fillStyle = '#07162647';
    ctx.fillRect(0, 0, 1536, 1024);
    if (this.showLimits) {
      ctx.fillStyle = '#4e071c99';
      makeTerrain(m.map).forEach((t, i) => {
        if (t !== 0) ctx.fillRect((i % COLS) * 8, Math.floor(i / COLS) * 8, 8, 8);
      });
      for (let x = 0; x <= 1536; x += 128) line(ctx, x, 0, x, 1024, '#cef1ff33', 1.5);
      for (let y = 0; y <= 1024; y += 128) line(ctx, 0, y, 1536, y, '#cef1ff33', 1.5);
    }
    const scale = clamp(760 / $('blueprint').clientWidth, 0.88, 1.55);
    const rich = competitiveBattle(battleSetup) && workshopFields(m);
    for (const key of landscapeFields) {
      const feature = ['rocks', 'groves'].includes(key);
      for (const [i, [x, y]] of m[key].entries()) {
        const pic = palette[key][1],
          img = art[0][pic];
        const w = feature ? 68 : key === 'crates' ? 43 * scale : 70 * scale,
          h = (w * img.height) / img.width;
        const color = key === 'deposits' ? '#ffbe56' : key === 'crates' ? '#e3cba0' : '#b5f5ee';
        contact(ctx, x, y, w * 0.65, 18, 0.86);
        if (!feature) oval(ctx, x, y, w * 0.54, w * 0.37, '#0a192391', color, 2);
        ctx.drawImage(img, x - w * 0.5, y - h * 0.67, w, h);
        if (key === 'deposits' && rich[i]) label(ctx, '+50%', x, y - h * 0.65, '#ffe3a1', 21 * scale);
      }
    }
    const colors = ['#6de0ff', '#ff6a51', '#7ef397', '#efaeff'];
    for (const [i, [x, y]] of m.starts.entries()) {
      const r = 31 * scale;
      oval(ctx, x, y, 92, 92, colors[i] + '22', colors[i] + 'ac', 2);
      oval(ctx, x, y, r, r, '#060f1de8', colors[i], 5);
      label(ctx, String(i + 1), x, y + r * 0.42, colors[i], r * 1.19);
    }
    if (cursor && this.tool !== 'move') {
      const ink = openLand(m.map, cursor) ? '#fdf8dd' : '#ff705e';
      oval(ctx, ...cursor, 34, 34, ink + '2a', ink, 3);
      if (this.mirror) oval(ctx, 1536 - cursor[0], 1024 - cursor[1], 34, 34, ink + '22', ink, 2);
    }
    screenEl.querySelector('[data-edit="undo"]').disabled = !this.undo.length;
    screenEl.querySelector('[data-edit="redo"]').disabled = !this.redo.length;
  },
};
